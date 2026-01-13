
import React, { useEffect, useRef } from 'react';
import * as d3 from 'd3';
import type { Profile } from '../core/tpo';

interface Props {
    data: Profile[];
    showCandles?: boolean;
    useLogScale?: boolean;
}

export const TPOChart: React.FC<Props> = ({ data, showCandles = false, useLogScale = false }) => {
    const svgRef = useRef<SVGSVGElement>(null);
    const wrapperRef = useRef<HTMLDivElement>(null);

    // State for Transforms
    const transformRef = useRef(d3.zoomIdentity);
    const stretchRef = useRef({ x: 1, y: 1 });
    const currentScales = useRef<{ x: d3.ScaleLinear<number, number>, y: d3.ScaleLinear<number, number> | d3.ScaleLogarithmic<number, number> } | null>(null);

    useEffect(() => {
        if (!data.length || !svgRef.current || !wrapperRef.current) return;

        const svg = d3.select(svgRef.current);
        svg.selectAll('*').remove(); // Clear previous

        const { clientWidth: width, clientHeight: height } = wrapperRef.current;

        // Margins
        const margin = { top: 20, right: 80, bottom: 30, left: 0 };
        const chartWidth = width - margin.left - margin.right;
        const chartHeight = height - margin.top - margin.bottom;

        // Global Domain
        const minPrice = d3.min(data, d => d.low) || 0;
        const maxPrice = d3.max(data, d => d.high) || 0;
        const pricePadding = (maxPrice - minPrice) * 0.05;

        // Base Scales
        const xScaleBase = d3.scaleLinear()
            .domain([-1, data.length])
            .range([0, chartWidth]);

        const yDomainBase = useLogScale
            ? [Math.max(minPrice, 0.000001), maxPrice * 1.05]
            : [minPrice - pricePadding, maxPrice + pricePadding];

        const yScaleBase = useLogScale
            ? d3.scaleLog().domain(yDomainBase).range([chartHeight, 0])
            : d3.scaleLinear().domain(yDomainBase).range([chartHeight, 0]);

        // Clip Path
        svg.append("defs").append("clipPath")
            .attr("id", "chart-clip")
            .append("rect")
            .attr("width", chartWidth)
            .attr("height", chartHeight);

        const mainGroup = svg.append('g')
            .attr('transform', `translate(${margin.left},${margin.top})`);

        const chartContent = mainGroup.append('g')
            .attr("clip-path", "url(#chart-clip)");

        // Axes Groups
        const xAxisGroup = mainGroup.append('g')
            .attr('transform', `translate(0,${chartHeight})`)
            .attr('class', 'axis x-axis');

        const yAxisGroup = mainGroup.append('g')
            .attr('transform', `translate(${chartWidth},0)`)
            .attr('class', 'axis y-axis');

        // Define Render Profiles
        const renderProfiles = (xSc: d3.ScaleLinear<number, number>, ySc: d3.ScaleLinear<number, number> | d3.ScaleLogarithmic<number, number>) => {
            chartContent.selectAll('*').remove();
            mainGroup.select('.composite-vp-layer').remove();

            const [minIdx, maxIdx] = xSc.domain();
            const start = Math.max(0, Math.floor(minIdx));
            const end = Math.min(data.length, Math.ceil(maxIdx));
            const visibleData = data.slice(start, end);

            // TPO Profiles
            visibleData.forEach((profile, i) => {
                const globalIndex = start + i;
                const x0 = xSc(globalIndex);
                const x1 = xSc(globalIndex + 1);
                const profileWidth = (x1 - x0) * 0.98;
                if (profileWidth < 2) return;
                const xStart = x0 + (x1 - x0) * 0.01;

                const maxBlocks = d3.max(profile.levels, l => l.blocks) || 1;
                const blockUnitWidth = profileWidth / maxBlocks;

                const group = chartContent.append('g');

                let detectedTick = 0;
                if (profile.levels.length > 1) {
                    detectedTick = Math.abs(profile.levels[0].price - profile.levels[1].price);
                } else { detectedTick = 10; }

                profile.levels.forEach(level => {
                    const yTop = ySc(level.price + detectedTick);
                    const yBottom = ySc(level.price);
                    const h = Math.abs(yBottom - yTop);
                    const groupFill = (level.price >= profile.vaLow && level.price <= profile.vaHigh) ? '#45a29e' : '#2a2e39';
                    const fill = level.price === profile.poc ? '#ffd700' : groupFill;

                    group.append('rect')
                        .attr('x', xStart)
                        .attr('y', yTop)
                        .attr('width', level.blocks * blockUnitWidth)
                        .attr('height', Math.max(h, 1))
                        .attr('fill', fill)
                        .attr('opacity', 0.8);
                });

                if (showCandles) {
                    const candleX = xStart + profileWidth / 2;
                    const candleWidth = Math.max(profileWidth * 0.1, 4);
                    group.append('line')
                        .attr('x1', candleX).attr('x2', candleX)
                        .attr('y1', ySc(profile.high)).attr('y2', ySc(profile.low))
                        .attr('stroke', '#ffffff').attr('stroke-width', 1).attr('opacity', 0.5);
                    const openY = ySc(profile.open);
                    const closeY = ySc(profile.close);
                    group.append('rect')
                        .attr('x', candleX - candleWidth / 2)
                        .attr('y', Math.min(openY, closeY))
                        .attr('width', candleWidth)
                        .attr('height', Math.max(Math.abs(openY - closeY), 1))
                        .attr('fill', profile.close >= profile.open ? '#66fcf1' : '#ff0055').attr('opacity', 0.9);
                }
            });

            // Composite VP
            if (data.length > 0) {
                const volMap = new Map<number, number>();
                let maxCompositeVol = 0;
                data.forEach(p => p.levels.forEach(l => {
                    const n = (volMap.get(l.price) || 0) + l.volume;
                    volMap.set(l.price, n);
                    if (n > maxCompositeVol) maxCompositeVol = n;
                }));

                const vpWidth = chartWidth * 0.15;
                const vpLayer = mainGroup.append('g').attr('class', 'composite-vp-layer');
                const globalTick = (data[0].levels.length > 1) ? Math.abs(data[0].levels[0].price - data[0].levels[1].price) : 10;

                volMap.forEach((vol, price) => {
                    const yTop = ySc(price + globalTick);
                    const yBottom = ySc(price);
                    const barW = (vol / maxCompositeVol) * vpWidth;
                    vpLayer.append('rect')
                        .attr('x', chartWidth - barW)
                        .attr('y', yTop)
                        .attr('width', barW)
                        .attr('height', Math.max(Math.abs(yBottom - yTop), 1))
                        .attr('fill', '#6a7e85').attr('opacity', 0.4);
                });
            }
        };

        // Create Crosshair Group (on top of everything)
        const crosshairGroup = svg.append('g')
            .attr('class', 'crosshair-layer')
            .style('pointer-events', 'none')
            .style('display', 'none');

        // Crosshair Lines
        const crosshairX = crosshairGroup.append('line')
            .attr('stroke', '#888')
            .attr('stroke-width', 1)
            .attr('stroke-dasharray', '4 4'); // Dotted

        const crosshairY = crosshairGroup.append('line')
            .attr('stroke', '#888')
            .attr('stroke-width', 1)
            .attr('stroke-dasharray', '4 4'); // Dotted

        // Axis Labels (Background + Text)
        // Y Axis Label
        const yLabelGroup = crosshairGroup.append('g');
        const yLabelBg = yLabelGroup.append('rect')
            .attr('fill', '#333')
            .attr('rx', 4);
        const yLabelText = yLabelGroup.append('text')
            .attr('fill', '#fff')
            .attr('font-size', '10px')
            .attr('alignment-baseline', 'middle');

        // X Axis Label
        const xLabelGroup = crosshairGroup.append('g');
        const xLabelBg = xLabelGroup.append('rect')
            .attr('fill', '#333')
            .attr('rx', 4);
        const xLabelText = xLabelGroup.append('text')
            .attr('fill', '#fff')
            .attr('font-size', '10px')
            .attr('text-anchor', 'middle')
            .attr('alignment-baseline', 'middle'); // Vertically centered

        // Define Update View Function
        const updateView = () => {
            const t = transformRef.current;
            const { x: sx, y: sy } = stretchRef.current;

            // X Scale Logic
            const newX = t.rescaleX(xScaleBase);
            const xD = newX.domain();
            const xC = (xD[0] + xD[1]) / 2;
            const xSpan = (xD[1] - xD[0]) * sx;
            newX.domain([xC - xSpan / 2, xC + xSpan / 2]);

            // Y Scale Logic
            const newY = useLogScale ? t.rescaleY(yScaleBase as d3.ScaleLogarithmic<number, number>) : t.rescaleY(yScaleBase as d3.ScaleLinear<number, number>);
            const yD = newY.domain();

            if (useLogScale) {
                const logMin = Math.log(yD[0] as number);
                const logMax = Math.log(yD[1] as number);
                const logCenter = (logMin + logMax) / 2;
                const logSpan = (logMax - logMin) * sy;
                newY.domain([Math.exp(logCenter - logSpan / 2), Math.exp(logCenter + logSpan / 2)]);
            } else {
                const yC = (yD[0] as number + (yD[1] as number)) / 2;
                const ySpan = ((yD[1] as number) - (yD[0] as number)) * sy;
                newY.domain([yC - ySpan / 2, yC + ySpan / 2]);
            }

            // Update Ref for MouseMove
            currentScales.current = { x: newX, y: newY };

            // Update Axes
            const xAxis = d3.axisBottom(newX).ticks(5).tickFormat((d) => {
                const idx = Math.floor(d as number);
                if (idx >= 0 && idx < data.length) return d3.timeFormat("%b %d %Y")(new Date(data[idx].startTime));
                return "";
            });
            xAxisGroup.call(xAxis);

            const yAxis = d3.axisRight(newY).ticks(10);
            yAxisGroup.call(yAxis);

            renderProfiles(newX, newY);
        };

        // Attach Behaviors
        const zoom = d3.zoom<SVGSVGElement, unknown>()
            .scaleExtent([0.5, 50])
            .on('zoom', (event) => {
                transformRef.current = event.transform;
                updateView();
            });

        // Mouse Move Handler
        svg.on('mousemove', (event) => {
            if (!currentScales.current) return;
            // Get mouse position relative to Chart Content (margin corrected)
            const [mouseX, mouseY] = d3.pointer(event);
            const chartX = mouseX - margin.left;
            const chartY = mouseY - margin.top;

            // Check Bounds
            if (chartX < 0 || chartX > chartWidth || chartY < 0 || chartY > chartHeight) {
                crosshairGroup.style('display', 'none');
                return;
            }

            crosshairGroup.style('display', null);

            // Update Lines
            // Vertical Line (Price Axis projection)
            crosshairY
                .attr('x1', margin.left).attr('x2', width - margin.right) // Span chart width + maybe labels?
                .attr('y1', mouseY).attr('y2', mouseY);

            // Horizontal Line (Time Axis projection)
            crosshairX
                .attr('x1', mouseX).attr('x2', mouseX)
                .attr('y1', margin.top).attr('y2', height - margin.bottom); // Span chart height

            // Calculate Values
            const { x, y } = currentScales.current;
            const price = y.invert(chartY);
            const dateIdx = x.invert(chartX);

            // Y Label (Price)
            const priceText = price.toFixed(2); // TODO: dynamic decimals based on tick size?
            yLabelText.text(priceText);
            const yBBox = yLabelText.node()?.getBBox();
            if (yBBox) {
                const pW = yBBox.width + 10;
                const pH = yBBox.height + 4; // Add padding
                // Position on Right Axis
                const labelX = width - margin.right + 2;
                yLabelGroup.attr('transform', `translate(${labelX}, ${mouseY})`);
                yLabelBg.attr('width', pW).attr('height', pH).attr('y', -pH / 2);
                yLabelText.attr('x', 2).attr('y', 1); // Slight offset
            }

            // X Label (Time)
            // Round index to integer
            const idx = Math.round(dateIdx);
            let dateText = "";
            if (idx >= 0 && idx < data.length) {
                dateText = d3.timeFormat("%b %d %Y %H:%M")(new Date(data[idx].startTime));
            } else {
                dateText = "Out of range";
            }

            xLabelText.text(dateText);
            const xBBox = xLabelText.node()?.getBBox();
            if (xBBox) {
                const dW = xBBox.width + 10;
                const dH = xBBox.height + 4;
                // Position on Bottom Axis
                const labelY = height - margin.bottom + 12; // Axis area
                xLabelGroup.attr('transform', `translate(${mouseX}, ${labelY})`);
                xLabelBg.attr('x', -dW / 2).attr('y', -dH / 2).attr('width', dW).attr('height', dH);
            }
        });

        svg.on('mouseleave', () => {
            crosshairGroup.style('display', 'none');
        });

        svg
            .attr('width', width)
            .attr('height', height)
            .call(zoom)
            .on("dblclick.zoom", null);

        const yDrag = d3.drag<SVGGElement, unknown>().on("drag", (event) => {
            stretchRef.current.y *= Math.exp(event.dy * 0.005);
            updateView();
        });
        const xDrag = d3.drag<SVGGElement, unknown>().on("drag", (event) => {
            stretchRef.current.x *= Math.exp(-event.dx * 0.005);
            updateView();
        });

        // Add Drag zones
        xAxisGroup.call(xDrag as any).style("cursor", "ew-resize")
            .append("rect").attr("width", chartWidth).attr("height", margin.bottom).attr("fill", "transparent");
        yAxisGroup.call(yDrag as any).style("cursor", "ns-resize")
            .append("rect").attr("width", margin.right).attr("height", chartHeight).attr("fill", "transparent");

        // Initial Draw
        updateView();

    }, [data, showCandles, useLogScale]);

    return (
        <div ref={wrapperRef} style={{ width: '100%', height: '100%', position: 'relative' }}>
            <svg ref={svgRef} style={{ width: '100%', height: '100%', display: 'block' }} />
        </div>
    );
};
